import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { authenticate } from '../../middlewares/authenticate.js';
import * as tasksController from './tasks.controller.js';
import { createTaskSchema, updateTaskSchema, listTasksQuerySchema, listMyTasksQuerySchema, updateTaskStatusSchema } from './tasks.validation.js';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/v1/tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: List tasks (admin gets all; member gets only tasks in their projects)
 *     security:
 *       - AdminAuth: []
 *       - MemberAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, maximum: 100 }
 *       - in: query
 *         name: projectId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *       - in: query
 *         name: assigneeId
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Array of tasks with pagination meta
 *       401:
 *         description: Missing or invalid token
 */
router.get('/', validate({ query: listTasksQuerySchema }), tasksController.list);

/**
 * @openapi
 * /api/v1/tasks/my:
 *   get:
 *     tags: [Tasks]
 *     summary: List tasks assigned to the current user
 *     security:
 *       - AdminAuth: []
 *       - MemberAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, maximum: 100 }
 *       - in: query
 *         name: projectId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *     responses:
 *       200:
 *         description: Array of tasks assigned to the caller with pagination meta
 *       401:
 *         description: Missing or invalid token
 */
router.get('/my', validate({ query: listMyTasksQuerySchema }), tasksController.listMy);

/**
 * @openapi
 * /api/v1/tasks/{id}:
 *   get:
 *     tags: [Tasks]
 *     summary: Get a task by ID
 *     security:
 *       - AdminAuth: []
 *       - MemberAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Task details
 *       401:
 *         description: Missing or invalid token
 *       404:
 *         description: Task not found
 */
router.get('/:id', tasksController.getOne);

/**
 * @openapi
 * /api/v1/tasks:
 *   post:
 *     tags: [Tasks]
 *     summary: Create a task in a project
 *     security:
 *       - AdminAuth: []
 *       - MemberAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [projectId, title]
 *             properties:
 *               projectId: { type: string, format: uuid }
 *               title: { type: string, example: Implement login }
 *               description: { type: string, example: Add JWT-based auth }
 *               status: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *               dueDate: { type: string, format: date-time }
 *               assigneeId: { type: string, format: uuid }
 *     responses:
 *       201:
 *         description: Task created
 *       400:
 *         description: Validation error or bad assignee
 *       401:
 *         description: Missing or invalid token
 *       404:
 *         description: Project not found or not accessible
 */
router.post('/', validate({ body: createTaskSchema }), tasksController.create);

/**
 * @openapi
 * /api/v1/tasks/{id}:
 *   patch:
 *     tags: [Tasks]
 *     summary: Update a task
 *     security:
 *       - AdminAuth: []
 *       - MemberAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string, example: Implement login }
 *               description: { type: string, example: Updated description }
 *               status: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *               dueDate: { type: string, format: date-time }
 *               assigneeId: { type: string, format: uuid, nullable: true }
 *     responses:
 *       200:
 *         description: Task updated
 *       400:
 *         description: Validation error or bad assignee
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Only the creator or an admin can edit this task
 *       404:
 *         description: Task not found
 */
router.patch('/:id', validate({ body: updateTaskSchema }), tasksController.update);

/**
 * @openapi
 * /api/v1/tasks/{id}/status:
 *   patch:
 *     tags: [Tasks]
 *     summary: Update only the status of a task
 *     security:
 *       - AdminAuth: []
 *       - MemberAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *     responses:
 *       200:
 *         description: Task status updated
 *       400:
 *         description: Validation error
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Only the assignee, creator, or an admin can change this task's status
 *       404:
 *         description: Task not found
 */
router.patch('/:id/status', validate({ body: updateTaskStatusSchema }), tasksController.updateStatus);

/**
 * @openapi
 * /api/v1/tasks/{id}:
 *   delete:
 *     tags: [Tasks]
 *     summary: Delete a task
 *     security:
 *       - AdminAuth: []
 *       - MemberAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Task deleted
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Only the creator or an admin can delete this task
 *       404:
 *         description: Task not found
 */
router.delete('/:id', tasksController.remove);

export { router as taskRoutes };
