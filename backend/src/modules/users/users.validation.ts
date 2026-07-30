import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const listUsersQuerySchema = paginationQuerySchema;

export const createUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  role: z.enum(['ADMIN', 'MEMBER']),
});

export const updateUserSchema = z
  .object({
    name: z.string().min(1).max(100).optional(),
    email: z.string().email().optional(),
    role: z.enum(['ADMIN', 'MEMBER']).optional(),
  })
  .refine((data) => data.name !== undefined || data.email !== undefined || data.role !== undefined, {
    message: 'At least one field (name, email, or role) must be provided',
  });
