import type { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as usersService from './users.service.js';

export const list = catchAsync(async (_req: Request, res: Response) => {
  const users = await usersService.listUsers();
  sendSuccess(res, 200, users);
});

export const create = catchAsync(async (req: Request, res: Response) => {
  const user = await usersService.createUser(req.body);
  sendSuccess(res, 201, user, 'User created');
});

export const update = catchAsync(async (req: Request, res: Response) => {
  const user = await usersService.updateUser(String(req.params.id), req.body);
  sendSuccess(res, 200, user, 'User updated');
});

export const remove = catchAsync(async (req: Request, res: Response) => {
  await usersService.deleteUser(String(req.params.id));
  sendSuccess(res, 200, null, 'User deleted');
});
