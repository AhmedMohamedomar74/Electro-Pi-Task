import { Router } from 'express';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { userRoutes } from '../modules/users/users.routes.js';
import { projectRoutes } from '../modules/projects/projects.routes.js';
import { taskRoutes } from '../modules/tasks/tasks.routes.js';

const v1Router = Router();

v1Router.use('/auth', authRoutes);
v1Router.use('/users', userRoutes);
v1Router.use('/projects', projectRoutes);
v1Router.use('/tasks', taskRoutes);

export { v1Router };
