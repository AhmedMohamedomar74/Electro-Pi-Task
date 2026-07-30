import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const listProjectsQuerySchema = paginationQuerySchema;

export const createProjectSchema = z.object({
  name: z.string().min(1).max(150),
  description: z.string().max(2000).optional(),
});

export const updateProjectSchema = z
  .object({
    name: z.string().min(1).max(150).optional(),
    description: z.string().max(2000).optional(),
  })
  .refine((d) => d.name !== undefined || d.description !== undefined, {
    message: 'At least one field (name or description) must be provided',
  });

export const addMemberSchema = z.object({
  userId: z.string().uuid(),
});
