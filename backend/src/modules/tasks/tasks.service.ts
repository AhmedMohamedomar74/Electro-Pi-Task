import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { safeUserSelect } from '../users/users.service.js';
import * as projectsService from '../projects/projects.service.js';
import { toSkipTake } from '../../utils/pagination.js';
import type { PaginationQuery } from '../../utils/pagination.js';
import type { Role, TaskStatus, TaskPriority } from '../../generated/prisma-client/client.js';

const taskInclude = {
  creator: { select: safeUserSelect },
  assignee: { select: safeUserSelect },
} as const;

type CurrentUser = { id: string; role: Role };

type ListFilters = PaginationQuery & {
  projectId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
};

export const listTasks = async (currentUser: CurrentUser, filters: ListFilters) => {
  const { skip, take } = toSkipTake(filters);

  const where = {
    ...(filters.projectId && { projectId: filters.projectId }),
    ...(filters.status && { status: filters.status }),
    ...(filters.priority && { priority: filters.priority }),
    ...(filters.assigneeId && { assigneeId: filters.assigneeId }),
    ...(currentUser.role !== 'ADMIN' && {
      project: { members: { some: { userId: currentUser.id } } },
    }),
  };

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({ where, include: taskInclude, orderBy: { createdAt: 'desc' }, skip, take }),
    prisma.task.count({ where }),
  ]);

  return { tasks, total };
};

const findTaskWithAccessCheck = async (id: string, currentUser: CurrentUser) => {
  const task = await prisma.task.findUnique({
    where: { id },
    include: { ...taskInclude, project: { include: { members: true } } },
  });
  if (!task) throw ApiError.notFound('Task not found');

  if (currentUser.role !== 'ADMIN') {
    const isMember = task.project.members.some((m) => m.userId === currentUser.id);
    if (!isMember) throw ApiError.notFound('Task not found');
  }

  return task;
};

const assertIsCreatorOrAdmin = (task: { creatorId: string }, currentUser: CurrentUser) => {
  if (currentUser.role !== 'ADMIN' && task.creatorId !== currentUser.id) {
    throw ApiError.forbidden('Only the task creator or an admin can perform this action');
  }
};

const stripMembers = <T extends { project: { members: unknown } }>(task: T) => {
  const { project, ...rest } = task;
  const { members: _members, ...projectRest } = project as { members: unknown } & Record<string, unknown>;
  return { ...rest, project: projectRest };
};

export const getTaskById = async (id: string, currentUser: CurrentUser) => {
  const task = await findTaskWithAccessCheck(id, currentUser);
  return stripMembers(task);
};

const assertAssigneeIsProjectMember = async (projectId: string, assigneeId: string) => {
  const membership = await prisma.projectMember.findUnique({
    where: { userId_projectId: { userId: assigneeId, projectId } },
  });
  if (!membership) throw ApiError.badRequest('Assignee must be a member of the project');
};

export const createTask = async (
  body: {
    projectId: string;
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    dueDate?: Date;
    assigneeId?: string;
  },
  currentUser: CurrentUser,
) => {
  await projectsService.getProjectById(body.projectId, currentUser);

  if (body.assigneeId) {
    await assertAssigneeIsProjectMember(body.projectId, body.assigneeId);
  }

  return prisma.task.create({
    data: {
      projectId: body.projectId,
      title: body.title,
      description: body.description,
      status: body.status,
      priority: body.priority,
      dueDate: body.dueDate,
      assigneeId: body.assigneeId,
      creatorId: currentUser.id,
    },
    include: taskInclude,
  });
};

export const updateTask = async (
  id: string,
  body: {
    title?: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    dueDate?: Date;
    assigneeId?: string | null;
  },
  currentUser: CurrentUser,
) => {
  const task = await findTaskWithAccessCheck(id, currentUser);

  assertIsCreatorOrAdmin(task, currentUser);

  if (body.assigneeId) {
    await assertAssigneeIsProjectMember(task.projectId, body.assigneeId);
  }

  return prisma.task.update({
    where: { id },
    data: body,
    include: taskInclude,
  });
};

export const listMyTasks = async (currentUser: CurrentUser, filters: PaginationQuery & { projectId?: string; status?: TaskStatus; priority?: TaskPriority }) => {
  return listTasks(currentUser, { ...filters, assigneeId: currentUser.id });
};

export const updateTaskStatus = async (id: string, status: TaskStatus, currentUser: CurrentUser) => {
  const task = await findTaskWithAccessCheck(id, currentUser);

  const allowed =
    currentUser.role === 'ADMIN' ||
    task.creatorId === currentUser.id ||
    task.assigneeId === currentUser.id;
  if (!allowed) {
    throw ApiError.forbidden('Only the assignee, the creator, or an admin can change this task\'s status');
  }

  return prisma.task.update({
    where: { id },
    data: { status },
    include: taskInclude,
  });
};

export const deleteTask = async (id: string, currentUser: CurrentUser) => {
  const task = await findTaskWithAccessCheck(id, currentUser);
  assertIsCreatorOrAdmin(task, currentUser);
  await prisma.task.delete({ where: { id } });
};
