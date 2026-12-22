import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { clearTestDB, setupTestDB, teardownTestDB } from './testDb.js';
import { registerAndLogin } from './helpers.js';

const app = createApp();

describe('Subjects, Topics, Tasks & User Isolation API', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('creates subjects, modules, topics and computes completion percentage', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent, { email: 'sub@example.com' });

    const createSub = await agent
      .post('/api/subjects')
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Data Structures & Algorithms', code: 'CS201', difficulty: 5, color: '#4F46E5' });
    expect(createSub.status).toBe(201);
    const subId = createSub.body.data.subject._id;

    // Duplicate subject code rejected
    const dup = await agent
      .post('/api/subjects')
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Duplicate Code', code: 'cs201', difficulty: 3 });
    expect(dup.status).toBe(409);

    const t1 = await agent
      .post(`/api/subjects/${subId}/topics`)
      .set('X-CSRF-Token', csrfToken)
      .send({ moduleName: 'Trees & Graphs', title: 'AVL Rotations', estimatedMinutes: 60 });
    const t2 = await agent
      .post(`/api/subjects/${subId}/topics`)
      .set('X-CSRF-Token', csrfToken)
      .send({ moduleName: 'Trees & Graphs', title: 'Dijkstra Shortest Path', estimatedMinutes: 45 });
    expect(t1.status).toBe(201);
    expect(t2.status).toBe(201);

    await agent
      .patch(`/api/subjects/${subId}/topics/${t1.body.data.topic._id}`)
      .set('X-CSRF-Token', csrfToken)
      .send({ completed: true });

    const detail = await agent.get(`/api/subjects/${subId}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.subject.completionPercentage).toBe(50);
    expect(detail.body.data.subject.completedTopics).toBe(1);
    expect(detail.body.data.subject.pendingTopics).toBe(1);
  });

  it('strictly isolates records across different users', async () => {
    const agentA = request.agent(app);
    const agentB = request.agent(app);
    const { csrfToken: csrfA } = await registerAndLogin(agentA, { email: 'alice@example.com' });
    const { csrfToken: csrfB } = await registerAndLogin(agentB, { email: 'bob@example.com' });

    const subA = await agentA
      .post('/api/subjects')
      .set('X-CSRF-Token', csrfA)
      .send({ name: 'Operating Systems', code: 'CS301', difficulty: 4 });
    const subAId = subA.body.data.subject._id;

    // User B cannot read, edit, delete, or reference User A's subject
    const readRes = await agentB.get(`/api/subjects/${subAId}`);
    expect(readRes.status).toBe(404);

    const patchRes = await agentB
      .patch(`/api/subjects/${subAId}`)
      .set('X-CSRF-Token', csrfB)
      .send({ name: 'Hijacked' });
    expect(patchRes.status).toBe(404);

    const hijackTask = await agentB
      .post('/api/tasks')
      .set('X-CSRF-Token', csrfB)
      .send({
        subjectId: subAId,
        title: 'Cross user task',
        dueDate: new Date().toISOString(),
        estimatedMinutes: 60,
      });
    expect(hijackTask.status).toBe(404);
  });

  it('supports backlog task filtering, overdue detection, and missed count boost', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent, { email: 'tasks@example.com' });

    const pastDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

    const tOverdue = await agent
      .post('/api/tasks')
      .set('X-CSRF-Token', csrfToken)
      .send({
        title: 'Pending DBMS Lecture 7',
        type: 'lecture',
        priority: 'critical',
        estimatedMinutes: 60,
        dueDate: pastDate,
      });
    expect(tOverdue.status).toBe(201);

    await agent
      .post('/api/tasks')
      .set('X-CSRF-Token', csrfToken)
      .send({
        title: 'CN Revision Notes',
        type: 'revision',
        priority: 'low',
        estimatedMinutes: 45,
        dueDate: futureDate,
      });

    const overdueList = await agent.get('/api/tasks?filter=overdue');
    expect(overdueList.status).toBe(200);
    expect(overdueList.body.data.tasks.length).toBe(1);
    expect(overdueList.body.data.summary.overdue).toBe(1);

    const missRes = await agent
      .post(`/api/tasks/${tOverdue.body.data.task._id}/miss`)
      .set('X-CSRF-Token', csrfToken);
    expect(missRes.status).toBe(200);
    expect(missRes.body.data.task.missedCount).toBe(1);

    const completeRes = await agent
      .patch(`/api/tasks/${tOverdue.body.data.task._id}`)
      .set('X-CSRF-Token', csrfToken)
      .send({ status: 'completed' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.task.completedAt).toBeTruthy();
  });
});
