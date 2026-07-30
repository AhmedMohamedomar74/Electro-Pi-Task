import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

const statusEnum = z.enum(['TODO', 'IN_PROGRESS', 'DONE']);
const priorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH']);

export const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
  dueDate: z.coerce.date().optional(),
  assigneeId: z.string().uuid().optional(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).optional(),
    status: statusEnum.optional(),
    priority: priorityEnum.optional(),
    dueDate: z.coerce.date().optional(),
    assigneeId: z.string().uuid().nullable().optional(),
  })
  .refine(
    (d) =>
      d.title !== undefined ||
      d.description !== undefined ||
      d.status !== undefined ||
      d.priority !== undefined ||
      d.dueDate !== undefined ||
      d.assigneeId !== undefined,
    { message: 'At least one field must be provided' },
  );

export const listTasksQuerySchema = paginationQuerySchema.extend({
  projectId: z.string().uuid().optional(),
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
  assigneeId: z.string().uuid().optional(),
});

export const updateTaskStatusSchema = z.object({
  status: statusEnum,
});

export const listMyTasksQuerySchema = paginationQuerySchema.extend({
  projectId: z.string().uuid().optional(),
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
});
