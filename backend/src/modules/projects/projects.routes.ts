import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import * as projectsController from './projects.controller.js';
import { createProjectSchema, updateProjectSchema, addMemberSchema, listProjectsQuerySchema } from './projects.validation.js';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/v1/projects:
 *   get:
 *     tags: [Projects]
 *     summary: List all projects (admin gets all; member gets only their own)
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
 *     responses:
 *       200:
 *         description: Array of projects
 *       401:
 *         description: Missing or invalid token
 */
router.get('/', validate({ query: listProjectsQuerySchema }), projectsController.list);

/**
 * @openapi
 * /api/v1/projects/{id}:
 *   get:
 *     tags: [Projects]
 *     summary: Get a project by ID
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
 *         description: Project details
 *       401:
 *         description: Missing or invalid token
 *       404:
 *         description: Project not found
 */
router.get('/:id', projectsController.getOne);

/**
 * @openapi
 * /api/v1/projects:
 *   post:
 *     tags: [Projects]
 *     summary: Create a new project (admin only)
 *     security:
 *       - AdminAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: Sprint 24 }
 *               description: { type: string, example: Tasks for the next sprint }
 *     responses:
 *       201:
 *         description: Project created
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 */
router.post('/', authorize('ADMIN'), validate({ body: createProjectSchema }), projectsController.create);

/**
 * @openapi
 * /api/v1/projects/{id}:
 *   patch:
 *     tags: [Projects]
 *     summary: Update a project (admin only)
 *     security:
 *       - AdminAuth: []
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
 *               name: { type: string, example: Sprint 24 Updated }
 *               description: { type: string, example: Updated description }
 *     responses:
 *       200:
 *         description: Project updated
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Project not found
 */
router.patch('/:id', authorize('ADMIN'), validate({ body: updateProjectSchema }), projectsController.update);

/**
 * @openapi
 * /api/v1/projects/{id}:
 *   delete:
 *     tags: [Projects]
 *     summary: Delete a project (admin only)
 *     security:
 *       - AdminAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Project deleted
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Project not found
 */
router.delete('/:id', authorize('ADMIN'), projectsController.remove);

/**
 * @openapi
 * /api/v1/projects/{id}/members:
 *   post:
 *     tags: [Projects]
 *     summary: Add a member to a project (admin only)
 *     security:
 *       - AdminAuth: []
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
 *             required: [userId]
 *             properties:
 *               userId: { type: string, format: uuid, example: 5d8f8... }
 *     responses:
 *       201:
 *         description: Member added
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Project or user not found
 *       409:
 *         description: User is already a member
 */
router.post('/:id/members', authorize('ADMIN'), validate({ body: addMemberSchema }), projectsController.addMember);

/**
 * @openapi
 * /api/v1/projects/{id}/members/{userId}:
 *   delete:
 *     tags: [Projects]
 *     summary: Remove a member from a project (admin only)
 *     security:
 *       - AdminAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Member removed
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Membership not found
 */
router.delete('/:id/members/:userId', authorize('ADMIN'), projectsController.removeMember);

export { router as projectRoutes };
