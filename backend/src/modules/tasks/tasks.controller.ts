import type { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import { buildMeta } from '../../utils/pagination.js';
import * as tasksService from './tasks.service.js';

export const list = catchAsync(async (req: Request, res: Response) => {
  const query = req.query as any;
  const { tasks, total } = await tasksService.listTasks(req.user!, query);
  sendSuccess(res, 200, tasks, 'Success', buildMeta(total, query.page, query.limit));
});

export const getOne = catchAsync(async (req: Request, res: Response) => {
  const task = await tasksService.getTaskById(String(req.params.id), req.user!);
  sendSuccess(res, 200, task);
});

export const create = catchAsync(async (req: Request, res: Response) => {
  const task = await tasksService.createTask(req.body, req.user!);
  sendSuccess(res, 201, task, 'Task created');
});

export const update = catchAsync(async (req: Request, res: Response) => {
  const task = await tasksService.updateTask(String(req.params.id), req.body, req.user!);
  sendSuccess(res, 200, task, 'Task updated');
});

export const listMy = catchAsync(async (req: Request, res: Response) => {
  const query = req.query as any;
  const { tasks, total } = await tasksService.listMyTasks(req.user!, query);
  sendSuccess(res, 200, tasks, 'Success', buildMeta(total, query.page, query.limit));
});

export const updateStatus = catchAsync(async (req: Request, res: Response) => {
  const task = await tasksService.updateTaskStatus(String(req.params.id), req.body.status, req.user!);
  sendSuccess(res, 200, task, 'Task status updated');
});

export const remove = catchAsync(async (req: Request, res: Response) => {
  await tasksService.deleteTask(String(req.params.id), req.user!);
  sendSuccess(res, 200, null, 'Task deleted');
});
