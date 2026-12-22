import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { clearTestDB, setupTestDB, teardownTestDB } from './testDb.js';
import { registerAndLogin } from './helpers.js';

const app = createApp();

describe('Record integrity', () => {
  beforeAll(async () => {
    await setupTestDB();
  });
  beforeEach(clearTestDB);
  afterAll(teardownTestDB);

  it('does not count a session with reversed timestamps', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent);
    await agent
      .post('/api/sessions')
      .set('X-CSRF-Token', csrfToken)
      .send({ durationMinutes: 30, startedAt: '2026-01-02', endedAt: '2026-01-01' })
      .expect(400);
    expect((await agent.get('/api/sessions')).body.data.summary.totalMinutes).toBe(0);
  });
  it('separates today from records dated for another day', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent);
    for (const offset of [0, 2])
      await agent
        .post('/api/sessions')
        .set('X-CSRF-Token', csrfToken)
        .send({
          durationMinutes: 20,
          endedAt: new Date(Date.now() + offset * 86400000).toISOString(),
        })
        .expect(201);
    expect((await agent.get('/api/sessions')).body.data.summary).toMatchObject({
      todayMinutes: 20,
      totalMinutes: 40,
    });
  });
  it('returns one saved record to concurrent timer retries', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent);
    const send = () =>
      agent
        .post('/api/sessions')
        .set('X-CSRF-Token', csrfToken)
        .send({ durationMinutes: 25, clientSessionId: 'simultaneous-save' });
    const res = await Promise.all([send(), send(), send()]);
    expect(res.map((r) => r.status).sort()).toEqual([200, 200, 201]);
    expect(new Set(res.map((r) => r.body.data.session._id)).size).toBe(1);
    expect((await agent.get('/api/sessions')).body.data.summary.totalMinutes).toBe(25);
  });
  it('returns validation errors for bad history filters', async () => {
    const agent = request.agent(app);
    await registerAndLogin(agent);
    for (const query of ['subjectId=invalid', 'limit=1.5', 'limit=0', 'limit=201'])
      await agent.get('/api/sessions?' + query).expect(400);
    await agent.get('/api/sessions?limit=30&subjectId=all').expect(200);
  });
  it('checks both charts and exports for impossible or truncated ranges', async () => {
    const agent = request.agent(app);
    await registerAndLogin(agent);
    for (const url of ['/api/analytics', '/api/analytics/export/csv']) {
      for (const query of [
        'from=2027-02-29',
        'from=2027-01-02&to=2027-01-01',
        'from=2028-01-01&to=2029-01-01',
      ])
        await agent.get(url + '?' + query).expect(400);
      await agent.get(url + '?from=2028-01-01&to=2028-12-31').expect(200);
    }
  });
  it('includes the whole final UTC day and exports only the signed-in student', async () => {
    const student = request.agent(app);
    for (const a of [student, request.agent(app)]) {
      const { csrfToken } = await registerAndLogin(a);
      for (const endedAt of ['2028-02-29T23:59:59.999Z', '2028-03-01T00:00:00Z'])
        await a
          .post('/api/sessions')
          .set('X-CSRF-Token', csrfToken)
          .send({ endedAt, durationMinutes: 10, notes: a === student ? 'my row' : 'other row' })
          .expect(201);
    }
    const { text } = await student
      .get('/api/analytics/export/csv?from=2028-02-29&to=2028-02-29')
      .expect(200);
    expect(text.trim().split('\n')).toHaveLength(2);
    expect(text).toContain('my row');
    expect(text).not.toContain('other row');
  });
  it('returns preferences even when the selected week has no plan', async () => {
    const agent = request.agent(app);
    await registerAndLogin(agent);
    const { body } = await agent.get('/api/schedules?weekStartDate=2027-01-04').expect(200);
    expect(body.data).toMatchObject({
      schedule: null,
      weekStartDate: '2027-01-04',
      preferences: { dailyGoalMinutes: 240 },
    });
  });
});
