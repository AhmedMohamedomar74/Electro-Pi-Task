import type { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import { buildMeta } from '../../utils/pagination.js';
import type { PaginationQuery } from '../../utils/pagination.js';
import * as projectsService from './projects.service.js';

export const list = catchAsync(async (req: Request, res: Response) => {
  const query = req.query as unknown as PaginationQuery;
  const { projects, total } = await projectsService.listProjects(req.user!, query);
  sendSuccess(res, 200, projects, 'Success', buildMeta(total, query.page, query.limit));
});

export const getOne = catchAsync(async (req: Request, res: Response) => {
  const project = await projectsService.getProjectById(String(req.params.id), req.user!);
  sendSuccess(res, 200, project);
});

export const create = catchAsync(async (req: Request, res: Response) => {
  const project = await projectsService.createProject(req.body);
  sendSuccess(res, 201, project, 'Project created');
});

export const update = catchAsync(async (req: Request, res: Response) => {
  const project = await projectsService.updateProject(String(req.params.id), req.body);
  sendSuccess(res, 200, project, 'Project updated');
});

export const remove = catchAsync(async (req: Request, res: Response) => {
  await projectsService.deleteProject(String(req.params.id));
  sendSuccess(res, 200, null, 'Project deleted');
});

export const addMember = catchAsync(async (req: Request, res: Response) => {
  const member = await projectsService.addMember(String(req.params.id), req.body.userId);
  sendSuccess(res, 201, member, 'Member added');
});

export const removeMember = catchAsync(async (req: Request, res: Response) => {
  await projectsService.removeMember(String(req.params.id), String(req.params.userId));
  sendSuccess(res, 200, null, 'Member removed');
});
