import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

let adminAuthHeader: string;
let memberAuthHeader: string;
let testProjectId: string;
let adminId: string;
let memberId: string;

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
});

describe('Projects module', () => {
  it('1. Member cannot create a project (403)', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', memberAuthHeader)
      .send({ name: 'Hacker Project' });

    expect(res.status).toBe(403);
  });

  it('2. Admin can create a project (201)', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', adminAuthHeader)
      .send({ name: 'Test Project', description: 'Created in test' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Test Project');
    testProjectId = res.body.data.id;
  });

  it('3. Member only sees projects they belong to', async () => {
    const memberRes = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', memberAuthHeader);

    expect(memberRes.status).toBe(200);
    const memberProjectIds = memberRes.body.data.map((p: { id: string }) => p.id);
    expect(memberProjectIds).not.toContain(testProjectId);
  });

  it('4. Admin can add and remove a member', async () => {
    const addRes = await request(app)
      .post(`/api/v1/projects/${testProjectId}/members`)
      .set('Authorization', adminAuthHeader)
      .send({ userId: memberId });

    expect(addRes.status).toBe(201);
    expect(addRes.body.success).toBe(true);

    const removeRes = await request(app)
      .delete(`/api/v1/projects/${testProjectId}/members/${memberId}`)
      .set('Authorization', adminAuthHeader);

    expect(removeRes.status).toBe(200);

    const removeAgainRes = await request(app)
      .delete(`/api/v1/projects/${testProjectId}/members/${memberId}`)
      .set('Authorization', adminAuthHeader);

    expect(removeAgainRes.status).toBe(404);
  });

  it('5. Non-member gets 404 on GET /projects/:id', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${testProjectId}`)
      .set('Authorization', memberAuthHeader);

    expect(res.status).toBe(404);
  });
});
