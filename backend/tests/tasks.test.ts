import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

let adminAuthHeader: string;
let memberAuthHeader: string;
let adminId: string;
let memberId: string;
let testProjectId: string;
let adminOnlyProjectId: string;

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme123';

beforeAll(async () => {
  const adminLoginRes = await request(app).post('/api/v1/auth/login').send({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  const adminScheme: string = adminLoginRes.body.data.scheme;
  const adminToken: string = adminLoginRes.body.data.accessToken;
  adminAuthHeader = `${adminScheme} ${adminToken}`;

  const adminMeRes = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', adminAuthHeader);
  adminId = adminMeRes.body.data.id;

  const memberLoginRes = await request(app).post('/api/v1/auth/login').send({
    email: 'member@example.com',
    password: 'demo1234',
  });
  const memberScheme: string = memberLoginRes.body.data.scheme;
  const memberToken: string = memberLoginRes.body.data.accessToken;
  memberAuthHeader = `${memberScheme} ${memberToken}`;

  const memberMeRes = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', memberAuthHeader);
  memberId = memberMeRes.body.data.id;

  // Create a project with both admin and member as members
  const sharedProjectRes = await request(app)
    .post('/api/v1/projects')
    .set('Authorization', adminAuthHeader)
    .send({ name: 'Shared Project', description: 'Both admin and member can access this' });
  testProjectId = sharedProjectRes.body.data.id;
  await request(app)
    .post(`/api/v1/projects/${testProjectId}/members`)
    .set('Authorization', adminAuthHeader)
    .send({ userId: memberId });

  // Create an admin-only project (member is NOT a member)
  const projectRes = await request(app)
    .post('/api/v1/projects')
    .set('Authorization', adminAuthHeader)
    .send({ name: 'Admin Only Project', description: 'Only admin can see this' });
  adminOnlyProjectId = projectRes.body.data.id;
});

describe('Tasks module', () => {
  let createdTaskId: string;

  it('1. Member cannot create a task in a project they do not belong to (404)', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: adminOnlyProjectId, title: 'Should not be created' });

    expect(res.status).toBe(404);
  });

  it('2. Member can create a task in their own project (201)', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: testProjectId, title: 'Member task' });

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Member task');
    expect(res.body.data.status).toBe('TODO');
    expect(res.body.data.creator.id).toBe(memberId);
    expect(res.body.data.projectId).toBe(testProjectId);
    createdTaskId = res.body.data.id;
  });

  it('3. Admin can create a task in a project they are not a member of (201)', async () => {
    // First add admin to the project so they can create tasks
    // Actually admin can bypass membership check - create in adminOnlyProject
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: adminOnlyProjectId, title: 'Admin task in restricted project' });

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Admin task in restricted project');
  });

  it('4. Creating a task with assigneeId set to a user who is not a member of that project (400)', async () => {
    // admin is not a member of testProjectId by default... actually admin IS a member
    // Let's use adminOnlyProject where member is not a member, try to assign to member
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: adminOnlyProjectId, title: 'Bad assignee task', assigneeId: memberId });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/assignee/i);
  });

  it('5. Updating a task assigneeId to a non-member (400)', async () => {
    // Use the task created in test 2 (member's task in testProject)
    // Try to assign to adminId... admin IS a member of testProject, so that would pass
    // Create a project where member is a member, but admin is not
    const freshProjectRes = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', adminAuthHeader)
      .send({ name: 'Member Only Project' });
    const memberOnlyProjectId = freshProjectRes.body.data.id;

    // Add only member to this project
    await request(app)
      .post(`/api/v1/projects/${memberOnlyProjectId}/members`)
      .set('Authorization', adminAuthHeader)
      .send({ userId: memberId });

    // Now admin creates a task in this project, then member tries to assign it to admin
    const taskRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: memberOnlyProjectId, title: 'Task for assignee test' });
    const taskId = taskRes.body.data.id;

    // Now try to update assigneeId to adminId (admin is NOT a member of this project)
    const updateRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set('Authorization', adminAuthHeader)
      .send({ assigneeId: adminId });

    expect(updateRes.status).toBe(400);
  });

  it('6. GET /tasks?projectId=<project member does not belong to> returns 200 with empty array', async () => {
    const res = await request(app)
      .get(`/api/v1/tasks`)
      .set('Authorization', memberAuthHeader)
      .query({ projectId: adminOnlyProjectId });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('7. GET /tasks/:id for a task in a project the member does not belong to returns 404', async () => {
    // Admin creates a task in adminOnlyProject
    const taskRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: adminOnlyProjectId, title: 'Hidden task' });
    const hiddenTaskId = taskRes.body.data.id;

    const res = await request(app)
      .get(`/api/v1/tasks/${hiddenTaskId}`)
      .set('Authorization', memberAuthHeader);

    expect(res.status).toBe(404);
  });

  it('8. Pagination: GET /tasks?limit=1&page=1 respects pagination and returns meta', async () => {
    const res = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .query({ limit: 1, page: 1 });

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(1);
    expect(res.body.meta.limit).toBe(1);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(res.body.data.length);
    expect(res.body.meta.totalPages).toBe(Math.ceil(res.body.meta.total / 1));
  });

  it('9. Member can update and delete a task in their own project (200)', async () => {
    // Create a task as member
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: testProjectId, title: 'Updatable task' });
    const updatableTaskId = createRes.body.data.id;

    // Update
    const updateRes = await request(app)
      .patch(`/api/v1/tasks/${updatableTaskId}`)
      .set('Authorization', memberAuthHeader)
      .send({ status: 'IN_PROGRESS' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.status).toBe('IN_PROGRESS');

    // Delete
    const deleteRes = await request(app)
      .delete(`/api/v1/tasks/${updatableTaskId}`)
      .set('Authorization', memberAuthHeader);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data).toBeNull();
  });

  it('10. Deleting a task with a nonexistent id returns 404', async () => {
    const res = await request(app)
      .delete('/api/v1/tasks/00000000-0000-0000-0000-000000000000')
      .set('Authorization', adminAuthHeader);

    expect(res.status).toBe(404);
  });

  it('12. GET /tasks/my as Member returns only tasks assigned to them', async () => {
    // Create a task assigned to member and one assigned to admin in the same project
    const taskForMember = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: testProjectId, title: 'My task', assigneeId: memberId });
    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: testProjectId, title: 'Not my task', assigneeId: adminId });

    const res = await request(app)
      .get('/api/v1/tasks/my')
      .set('Authorization', memberAuthHeader);

    expect(res.status).toBe(200);
    const ids = res.body.data.map((t: { id: string }) => t.id);
    expect(ids).toContain(taskForMember.body.data.id);
    for (const t of res.body.data) {
      expect(t.assignee.id).toBe(memberId);
    }
  });

  it('13. GET /tasks/my as Admin returns only tasks assigned to admin', async () => {
    const res = await request(app)
      .get('/api/v1/tasks/my')
      .set('Authorization', adminAuthHeader);

    expect(res.status).toBe(200);
    for (const t of res.body.data) {
      expect(t.assignee.id).toBe(adminId);
    }
  });

  it('14. GET /tasks/my?status=DONE filters correctly on top of implicit assignee scope', async () => {
    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: testProjectId, title: 'My done task', status: 'DONE', assigneeId: memberId });

    const res = await request(app)
      .get('/api/v1/tasks/my')
      .set('Authorization', memberAuthHeader)
      .query({ status: 'DONE' });

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    for (const t of res.body.data) {
      expect(t.assignee.id).toBe(memberId);
      expect(t.status).toBe('DONE');
    }
  });

  it('15. Unassigned task never appears in GET /tasks/my for anyone', async () => {
    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: testProjectId, title: 'Unassigned task' });

    const memberRes = await request(app)
      .get('/api/v1/tasks/my')
      .set('Authorization', memberAuthHeader);
    const adminRes = await request(app)
      .get('/api/v1/tasks/my')
      .set('Authorization', adminAuthHeader);

    for (const t of memberRes.body.data) {
      expect(t.assignee.id).toBe(memberId);
    }
    for (const t of adminRes.body.data) {
      expect(t.assignee.id).toBe(adminId);
    }
  });

  it('16. Non-creator non-assignee member cannot update a task (403)', async () => {
    // Admin creates an unassigned task in shared project
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: testProjectId, title: 'Admin-owned task' });
    const taskId = createRes.body.data.id;

    // Member (belongs to project but is neither creator nor assignee) tries to update
    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set('Authorization', memberAuthHeader)
      .send({ priority: 'HIGH' });

    expect(res.status).toBe(403);
  });

  it('17. Assignee cannot full-edit via PATCH /tasks/:id (403)', async () => {
    // Admin creates a task assigned to member in shared project
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: testProjectId, title: 'Task assigned to member', assigneeId: memberId });
    const taskId = createRes.body.data.id;

    // Member is the assignee but not the creator — full edit should be 403
    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set('Authorization', memberAuthHeader)
      .send({ priority: 'HIGH' });

    expect(res.status).toBe(403);
  });

  it('18. Assignee CAN change status via PATCH /tasks/:id/status (200)', async () => {
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: testProjectId, title: 'Status-change test', assigneeId: memberId });
    const taskId = createRes.body.data.id;

    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set('Authorization', memberAuthHeader)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('IN_PROGRESS');
  });

  it('19. Non-creator non-assignee member cannot change status via /status (403)', async () => {
    // Admin creates an unassigned task in shared project
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: testProjectId, title: 'Admin task for status test' });
    const taskId = createRes.body.data.id;

    // Member belongs to project but is neither creator nor assignee
    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set('Authorization', memberAuthHeader)
      .send({ status: 'DONE' });

    expect(res.status).toBe(403);
  });

  it('20. Non-creator non-assignee member cannot delete a task (403)', async () => {
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: testProjectId, title: 'Task to be protected' });
    const taskId = createRes.body.data.id;

    const res = await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set('Authorization', memberAuthHeader);

    expect(res.status).toBe(403);
  });

  it('21. Assignee cannot delete a task (403)', async () => {
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: testProjectId, title: 'Assigned task for delete test', assigneeId: memberId });
    const taskId = createRes.body.data.id;

    const res = await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set('Authorization', memberAuthHeader);

    expect(res.status).toBe(403);
  });

  it('22. Creator (who is not the assignee) can still fully edit and delete their own task (200)', async () => {
    // Admin creates a task assigned to member (admin = creator, not assignee)
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', adminAuthHeader)
      .send({ projectId: testProjectId, title: 'Creator-edit test', assigneeId: memberId });
    const taskId = createRes.body.data.id;

    // Admin (creator, not assignee) can edit
    const editRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set('Authorization', adminAuthHeader)
      .send({ title: 'Edited by creator' });

    expect(editRes.status).toBe(200);
    expect(editRes.body.data.title).toBe('Edited by creator');

    // Admin (creator) can delete
    const deleteRes = await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set('Authorization', adminAuthHeader);

    expect(deleteRes.status).toBe(200);
  });

  it('11. Filtering: GET /tasks?projectId=...&status=DONE returns only matching tasks', async () => {
    // Create two tasks with different statuses
    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: testProjectId, title: 'Todo task', status: 'TODO' });
    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .send({ projectId: testProjectId, title: 'Done task', status: 'DONE' });

    const res = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', memberAuthHeader)
      .query({ projectId: testProjectId, status: 'DONE' });

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    for (const task of res.body.data) {
      expect(task.status).toBe('DONE');
    }
  });
});
