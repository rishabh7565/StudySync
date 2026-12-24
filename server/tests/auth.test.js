import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { clearTestDB, setupTestDB, teardownTestDB } from './testDb.js';
import { extractCookie, registerAndLogin } from './helpers.js';

const app = createApp();

describe('Authentication & Preferences API', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  it('revokes old session cookies on password change', async () => {
    const agent = request.agent(app);
    const { csrfToken, res, payload } = await registerAndLogin(agent);
    const previous = extractCookie(res.headers['set-cookie'], 'studysync_token');
    await agent.patch('/api/auth/password').set('X-CSRF-Token', csrfToken)
      .send({ currentPassword: payload.password, newPassword: payload.password + '2' }).expect(200);
    await agent.get('/api/auth/me').expect(200);
    await request(app).get('/api/auth/me').set('Cookie', 'studysync_token=' + previous).expect(401);
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('registers a user, sets HTTP-only auth cookie, and hides passwordHash', async () => {
    const agent = request.agent(app);
    const { res } = await registerAndLogin(agent, {
      name: 'Priya Nair',
      email: 'priya@example.com',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('priya@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.preferences.dailyGoalMinutes).toBe(240);

    const cookies = res.headers['set-cookie'] || [];
    const authCookie = cookies.find((c) => c.startsWith('studysync_token='));
    expect(authCookie).toBeDefined();
    expect(authCookie.toLowerCase()).toContain('httponly');
    expect(extractCookie(cookies, 'studysync_csrf')).toBeTruthy();
  });

  it('rejects duplicate email registration with 409', async () => {
    const agent = request.agent(app);
    await registerAndLogin(agent, { email: 'dup@example.com' });
    const dupRes = await agent.post('/api/auth/register').send({
      name: 'Second User',
      email: 'dup@example.com',
      password: 'Password123',
    });
    expect(dupRes.status).toBe(409);
  });

  it('rejects weak password and invalid login credentials', async () => {
    const weakRes = await request(app).post('/api/auth/register').send({
      name: 'Weak Pass',
      email: 'weak@example.com',
      password: 'abc',
    });
    expect(weakRes.status).toBe(400);

    await registerAndLogin(request.agent(app), {
      email: 'real@example.com',
      password: 'ValidPassword1',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'real@example.com',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);
  });

  it('protects /api/auth/me when unauthenticated and allows authenticated access', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const agent = request.agent(app);
    await registerAndLogin(agent, { email: 'me@example.com' });
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('me@example.com');
  });

  it('enforces CSRF double-submit token on state-changing routes', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent, { email: 'csrf@example.com' });

    const missingCsrf = await agent.patch('/api/auth/profile').send({ name: 'New Name' });
    expect(missingCsrf.status).toBe(403);

    const validCsrf = await agent
      .patch('/api/auth/profile')
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Updated Name', semester: 'Semester 5' });
    expect(validCsrf.status).toBe(200);
    expect(validCsrf.body.data.user.name).toBe('Updated Name');
    expect(validCsrf.body.data.user.semester).toBe('Semester 5');
  });

  it('updates study preferences and rejects invalid preferred hours', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent, { email: 'prefs@example.com' });

    const invalid = await agent
      .patch('/api/preferences')
      .set('X-CSRF-Token', csrfToken)
      .send({ preferredStartHour: 18, preferredEndHour: 10 });
    expect(invalid.status).toBe(400);

    const valid = await agent
      .patch('/api/preferences')
      .set('X-CSRF-Token', csrfToken)
      .send({ dailyGoalMinutes: 300, theme: 'dark', preferredStartHour: 8, preferredEndHour: 21 });
    expect(valid.status).toBe(200);
    expect(valid.body.data.preferences.dailyGoalMinutes).toBe(300);
    expect(valid.body.data.preferences.theme).toBe('dark');
  });

  it('changes password and cascades account deletion with typed DELETE confirmation', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent, {
      email: 'lifecycle@example.com',
      password: 'OldPassword1',
    });

    const pwRes = await agent
      .patch('/api/auth/password')
      .set('X-CSRF-Token', csrfToken)
      .send({ currentPassword: 'OldPassword1', newPassword: 'NewPassword2' });
    expect(pwRes.status).toBe(200);
    const rotatedCsrf = pwRes.body.data.csrfToken;

    await agent.post('/api/auth/logout');

    const oldLogin = await agent.post('/api/auth/login').send({
      email: 'lifecycle@example.com',
      password: 'OldPassword1',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await agent.post('/api/auth/login').send({
      email: 'lifecycle@example.com',
      password: 'NewPassword2',
    });
    expect(newLogin.status).toBe(200);
    const freshCsrf = newLogin.body.data.csrfToken || rotatedCsrf;

    const badConfirm = await agent
      .delete('/api/auth/account')
      .set('X-CSRF-Token', freshCsrf)
      .send({ password: 'NewPassword2', confirmation: 'WRONG' });
    expect(badConfirm.status).toBe(400);

    const delRes = await agent
      .delete('/api/auth/account')
      .set('X-CSRF-Token', freshCsrf)
      .send({ password: 'NewPassword2', confirmation: 'DELETE' });
    expect(delRes.status).toBe(200);

    const afterDel = await agent.get('/api/auth/me');
    expect(afterDel.status).toBe(401);
  });
  it('preserves sibling options while saving changes from Settings', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent);
    const save = (body) =>
      agent.patch('/api/preferences').set('X-CSRF-Token', csrfToken).send(body).expect(200);
    await save({ notifications: { sound: false }, pomodoro: { focusMinutes: 35 } });
    await save({ notifications: { deadlines: false }, pomodoro: { shortBreakMinutes: 7 } });
    const { body } = await agent.get('/api/preferences').expect(200);
    expect(body.data.preferences).toMatchObject({
      notifications: { sound: false, deadlines: false, dailySummary: true },
      pomodoro: { focusMinutes: 35, shortBreakMinutes: 7, longBreakMinutes: 15 },
    });
  });
});

it('keeps personal API responses out of the browser cache', async () => {
  const response = await request(app).get('/api/auth/me').expect(401);
  expect(response.headers['cache-control']).toContain('no-store');
});
