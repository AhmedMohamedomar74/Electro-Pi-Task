import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import * as usersController from './users.controller.js';
import { createUserSchema, updateUserSchema, listUsersQuerySchema } from './users.validation.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

/**
 * @openapi
 * /api/v1/users:
 *   get:
 *     tags: [Users]
 *     summary: List all users (admin only)
 *     security:
 *       - AdminAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, maximum: 100 }
 *     responses:
 *       200:
 *         description: Array of users
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 */
router.get('/', validate({ query: listUsersQuerySchema }), usersController.list);

/**
 * @openapi
 * /api/v1/users:
 *   post:
 *     tags: [Users]
 *     summary: Create a user with explicit role (admin only)
 *     security:
 *       - AdminAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, role]
 *             properties:
 *               name: { type: string, example: Jane Doe }
 *               email: { type: string, format: email, example: jane@example.com }
 *               password: { type: string, format: password, example: secret123 }
 *               role: { type: string, enum: [ADMIN, MEMBER], example: MEMBER }
 *     responses:
 *       201:
 *         description: User created, verification link emailed
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 *       409:
 *         description: Email already registered
 */
router.post('/', validate({ body: createUserSchema }), usersController.create);

/**
 * @openapi
 * /api/v1/users/{id}:
 *   patch:
 *     tags: [Users]
 *     summary: Update a user's name, email, or role (admin only)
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
 *               name: { type: string, example: Jane Updated }
 *               email: { type: string, format: email, example: jane.updated@example.com }
 *               role: { type: string, enum: [ADMIN, MEMBER], example: MEMBER }
 *     responses:
 *       200:
 *         description: User updated
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: User not found
 *       409:
 *         description: Email already taken
 */
router.patch('/:id', validate({ body: updateUserSchema }), usersController.update);

/**
 * @openapi
 * /api/v1/users/{id}:
 *   delete:
 *     tags: [Users]
 *     summary: Delete a user (admin only)
 *     security:
 *       - AdminAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: User deleted
 *       401:
 *         description: Missing or invalid token
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: User not found
 */
router.delete('/:id', usersController.remove);

export { router as userRoutes };
