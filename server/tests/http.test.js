import request from 'supertest';
import { expect, it } from 'vitest';
import { createApp } from '../app.js';

const app = createApp();
it('explains invalid JSON without echoing the input', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .type('json')
    .send('{"name": "private entry",}')
    .expect(400);
  expect(response.body.message).toMatch(/JSON/);
  expect(response.text).not.toContain('private entry');
});
it('explains the body limit before attempting to save data', async () => {
  const response = await request(app)
    .post('/api/notes')
    .send({ content: 'z'.repeat(1024 * 1024) })
    .expect(413);
  expect(response.body.message).toContain('1 MB');
});

it('rejects unrelated origins before authentication', async () => {
  await request(app).post('/api/auth/login').set('Origin', 'https://untrusted.invalid').send({}).expect(403);
});
