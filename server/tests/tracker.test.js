import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { clearTestDB, setupTestDB, teardownTestDB } from './testDb.js';
import { registerAndLogin } from './helpers.js';

const app = createApp();

describe('Schedules, Sessions, Assignments, Exams, Notes & Analytics API', () => {
  it('counts each miss once and keeps the planning range when rebuilding', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent);
    const post = (path, body) =>
      agent
        .post('/api/' + path)
        .set('X-CSRF-Token', csrfToken)
        .send(body);
    const weekStartDate = '2026-12-21';
    const plan = { weekStartDate, today: '2026-12-22' };
    await post('tasks', {
      title: 'Practice AVL',
      estimatedMinutes: 60,
      dueDate: '2026-12-23',
    }).expect(201);
    const gen = await post('schedules/generate', { ...plan, days: 3, dailyCapMinutes: 30 }).expect(
      200
    );
    const slots = gen.body.data.schedule.slots;
    expect(slots.map((s) => s.date)).toEqual(['2026-12-22', '2026-12-23']);
    const edit = (payload) =>
      agent
        .patch('/api/schedules/' + weekStartDate + '/slots/' + slots[0].slotId)
        .set('X-CSRF-Token', csrfToken)
        .send(payload);
    await edit({ date: '2026-12-24' }).expect(400);
    await edit({ date: '2026-02-31' }).expect(400);
    await edit({ status: 'missed' }).expect(200);
    const updated = await post('schedules/reschedule', plan).expect(200);
    expect(updated.body.data.meta.dailyCapMinutes).toBe(30);
    expect(updated.body.data.meta.daysPlanned).toBe(3);
    expect((await agent.get('/api/tasks')).body.data.tasks[0].missedCount).toBe(1);
    await post('schedules/reschedule', { weekStartDate, today: '2026-12-24' }).expect(400);
  });

  beforeAll(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  it('records separate manual sessions when no retry key is supplied', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent);
    const submit = () =>
      agent
        .post('/api/sessions')
        .set('X-CSRF-Token', csrfToken)
        .send({ mode: 'manual', durationMinutes: 15 })
        .expect(201);
    const first = await submit();
    const second = await submit();
    expect(first.body.data.session.clientSessionId).not.toBe(
      second.body.data.session.clientSessionId
    );
    expect((await agent.get('/api/sessions')).body.data.summary.totalMinutes).toBe(30);
  });

  it('prevents duplicate Pomodoro session saves via clientSessionId', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent, { email: 'pomo@example.com' });

    const payload = {
      mode: 'pomodoro',
      durationMinutes: 25,
      notes: 'Graph traversal focus block',
      clientSessionId: 'pomo-unique-001',
    };

    const first = await agent.post('/api/sessions').set('X-CSRF-Token', csrfToken).send(payload);
    expect(first.status).toBe(201);
    expect(first.body.duplicate).toBe(false);

    const second = await agent.post('/api/sessions').set('X-CSRF-Token', csrfToken).send(payload);
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);

    const list = await agent.get('/api/sessions');
    expect(list.body.data.sessions.length).toBe(1);
    expect(list.body.data.summary.totalMinutes).toBe(25);
  });

  it('generates weekly schedule, locks a slot, detects overlaps, and preserves lock', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent, { email: 'sched@example.com' });

    const sub = await agent
      .post('/api/subjects')
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Computer Networks', code: 'CS304', difficulty: 4 });
    const subId = sub.body.data.subject._id;

    await agent.post('/api/tasks').set('X-CSRF-Token', csrfToken).send({
      subjectId: subId,
      title: 'TCP Congestion Control',
      type: 'chapter',
      priority: 'high',
      estimatedMinutes: 120,
      dueDate: '2026-12-26T00:00:00.000Z',
    });

    const gen = await agent
      .post('/api/schedules/generate')
      .set('X-CSRF-Token', csrfToken)
      .send({ weekStartDate: '2026-12-21', today: '2026-12-21', dailyCapMinutes: 180 });
    expect(gen.status).toBe(200);
    const slots = gen.body.data.schedule.slots;
    expect(slots.length).toBeGreaterThanOrEqual(2);

    // Attempt overlapping move -> 409
    const overlapRes = await agent
      .patch(`/api/schedules/2026-12-21/slots/${slots[1].slotId}`)
      .set('X-CSRF-Token', csrfToken)
      .send({
        date: slots[0].date,
        startMinutes: slots[0].startMinutes,
        endMinutes: slots[0].endMinutes,
      });
    expect(overlapRes.status).toBe(409);

    // Lock slot 0 and regenerate
    await agent
      .patch(`/api/schedules/2026-12-21/slots/${slots[0].slotId}`)
      .set('X-CSRF-Token', csrfToken)
      .send({ locked: true });

    const regen = await agent
      .post('/api/schedules/generate')
      .set('X-CSRF-Token', csrfToken)
      .send({ weekStartDate: '2026-12-21', today: '2026-12-21', dailyCapMinutes: 180 });
    expect(regen.status).toBe(200);
    expect(
      regen.body.data.schedule.slots.some((s) => s.slotId === slots[0].slotId && s.locked)
    ).toBe(true);
  });

  it('handles assignments, exams, notes CRUD, dashboard stats, analytics and CSV neutralization', async () => {
    const agent = request.agent(app);
    const { csrfToken } = await registerAndLogin(agent, { email: 'full@example.com' });

    const sub = await agent
      .post('/api/subjects')
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Database Systems', code: 'CS204', difficulty: 4, color: '#14B8A6' });
    const subId = sub.body.data.subject._id;

    const asg = await agent
      .post('/api/assignments')
      .set('X-CSRF-Token', csrfToken)
      .send({
        subjectId: subId,
        title: 'SQL Lab Sheet 4',
        dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
        priority: 'high',
        weightage: 10,
      });
    expect(asg.status).toBe(201);

    const exam = await agent
      .post('/api/exams')
      .set('X-CSRF-Token', csrfToken)
      .send({
        subjectId: subId,
        title: 'DBMS Midsem',
        examType: 'midsem',
        examDate: new Date(Date.now() + 6 * 86400000).toISOString(),
        venue: 'Hall B-201',
      });
    expect(exam.status).toBe(201);
    expect(exam.body.data.exam.daysRemaining).toBeGreaterThanOrEqual(5);

    const note = await agent
      .post('/api/notes')
      .set('X-CSRF-Token', csrfToken)
      .send({
        subjectId: subId,
        title: 'BCNF Checklist',
        content: '# BCNF Rules\nEvery determinant is a superkey.',
        tags: ['Normalization', 'Midsem'],
        pinned: true,
      });
    expect(note.status).toBe(201);

    const noteSearch = await agent.get('/api/notes?search=BCNF&tag=midsem');
    expect(noteSearch.body.data.notes.length).toBe(1);

    // Log session containing CSV formula payload to test sanitization
    await agent.post('/api/sessions').set('X-CSRF-Token', csrfToken).send({
      subjectId: subId,
      mode: 'manual',
      durationMinutes: 60,
      notes: '=SUM(A1:A2)',
    });

    const dash = await agent.get('/api/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.body.data.stats.totalSubjects).toBe(1);
    expect(dash.body.data.stats.totalStudyMinutes).toBe(60);
    expect(dash.body.data.upcomingDeadlines.length).toBe(2);

    const analytics = await agent.get('/api/analytics');
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.summary.totalMinutes).toBe(60);
    expect(analytics.body.data.subjectDistribution[0].code).toBe('CS204');

    const csvRes = await agent.get('/api/analytics/export/csv');
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain("'=SUM(A1:A2)");
  });

  it('prevents MongoDB operator injection keys in payloads', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $gt: '' } });
    expect(res.status).toBe(400);
  });
});
