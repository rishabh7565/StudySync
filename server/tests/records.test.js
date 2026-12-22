import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { clearTestDB, setupTestDB, teardownTestDB } from './testDb.js';
import { registerAndLogin } from './helpers.js';

const app = createApp();

describe('Record integrity', () => {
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
});
