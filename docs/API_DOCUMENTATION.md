# StudySync — REST API Documentation

Base URL (local): `http://localhost:5000/api`  
Base URL (production): `<your-deployed-url>/api`

## Authentication & CSRF Rules

- Protected routes require a valid JWT sent via the HTTP-only cookie `studysync_token` (or `Authorization: Bearer <token>`).
- State-changing requests (`POST`, `PATCH`, `DELETE`) on authenticated routes require the double-submit CSRF header:
  - Header: `X-CSRF-Token: <value from studysync_csrf cookie or login/register response>`
- All list/get/update/delete queries are strictly scoped to the authenticated user (`userId: req.user._id`).

## Error Response Format

```json
{
  "success": false,
  "message": "Human-readable error description",
  "details": [{ "field": "email", "message": "Please enter a valid email address" }]
}
```

---

## Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns service & MongoDB connection state (`200` healthy, `503` degraded). |

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create student account, default preferences, issue JWT & CSRF cookies. |
| `POST` | `/api/auth/login` | Public | Authenticate email/password, issue JWT & CSRF cookies. |
| `POST` | `/api/auth/logout` | Public | Clear auth and CSRF cookies. |
| `GET` | `/api/auth/me` | Required | Return authenticated user profile & preferences. |
| `PATCH` | `/api/auth/profile` | Required + CSRF | Update `name`, `bio`, `university`, `semester`. |
| `PATCH` | `/api/auth/password` | Required + CSRF | Verify `currentPassword`, hash & save `newPassword`, rotate cookies. |
| `DELETE` | `/api/auth/account` | Required + CSRF | Verify `password` + `confirmation: "DELETE"`, cascade delete all user records. |

## Preferences (`/api/preferences`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/preferences` | Required | Fetch daily goal, study hours, theme, notifications, Pomodoro durations. |
| `PATCH` | `/api/preferences` | Required + CSRF | Update study preferences (`preferredEndHour > preferredStartHour` enforced). |

## Dashboard (`/api/dashboard`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard` | Required | Live DB summary: KPIs, streak, today's schedule, upcoming deadlines, 7-day chart, subject progress, recent activity. |

## Subjects & Topics (`/api/subjects`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/subjects?search=&difficulty=` | Required | List subjects enriched with topic completion %, logged minutes, and pending task counts. |
| `POST` | `/api/subjects` | Required + CSRF | Create subject (`code` unique per user). |
| `GET` | `/api/subjects/:id` | Required | Get subject detail with topics, linked tasks, exams, and assignments. |
| `PATCH` | `/api/subjects/:id` | Required + CSRF | Update subject metadata. |
| `DELETE` | `/api/subjects/:id` | Required + CSRF | Delete subject + child topics; detach optional references on other records. |
| `POST` | `/api/subjects/:id/modules` | Required + CSRF | Add embedded module name. |
| `DELETE` | `/api/subjects/:id/modules/:moduleId` | Required + CSRF | Delete module; move its topics to `"General"`. |
| `POST` | `/api/subjects/:id/topics` | Required + CSRF | Create topic inside subject/module. |
| `PATCH` | `/api/subjects/:id/topics/:topicId` | Required + CSRF | Update topic or toggle `completed`. |
| `DELETE` | `/api/subjects/:id/topics/:topicId` | Required + CSRF | Delete topic and detach `topicId` on tasks. |

## Backlogs / Tasks (`/api/tasks`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/tasks?filter=&type=&priority=&subjectId=&search=&sort=` | Required | List tasks (`filter`: `active`, `high-priority`, `overdue`, `upcoming`, `completed`, `all`) + summary counters. |
| `POST` | `/api/tasks` | Required + CSRF | Create backlog item (verifies `subjectId`/`topicId` ownership). |
| `PATCH` | `/api/tasks/:id` | Required + CSRF | Update task fields or completion status. |
| `POST` | `/api/tasks/:id/miss` | Required + CSRF | Increment `missedCount` to boost priority in scheduler. |
| `DELETE` | `/api/tasks/:id` | Required + CSRF | Delete backlog item. |

## Smart Scheduler (`/api/schedules`)

Generate and reschedule accept an optional `today` field in YYYY-MM-DD format for the student’s local date. UTC is the fallback. Completed slots keep their credit, and new sessions skip older dates. An expired plan returns HTTP 400.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/schedules?weekStartDate=YYYY-MM-DD` | Required | Fetch saved weekly schedule. |
| `POST` | `/api/schedules/generate` | Required + CSRF | Run Binary Max-Heap weighted scheduler; preserve locked/completed slots. |
| `POST` | `/api/schedules/reschedule` | Required + CSRF | Reallocate unfinished work within the saved day count and daily cap. The missed count changes when a slot is marked missed. |
| `PATCH` | `/api/schedules/:weekStartDate/slots/:slotId` | Required + CSRF | Lock/unlock, move/resize (409 on overlap), mark completed (optional `logSession: true`), or mark missed. |

## Study Sessions (`/api/sessions`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/sessions?subjectId=&limit=` | Required | Fetch session history + today/total summaries. |
| `POST` | `/api/sessions` | Required + CSRF | Log session (`clientSessionId` enforces idempotent duplicate prevention). |
| `DELETE` | `/api/sessions/:id` | Required + CSRF | Delete a logged study session. |

## Assignments (`/api/assignments`) & Exams (`/api/exams`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/assignments?status=&subjectId=` | Required | List assignments with `isOverdue` flag. |
| `POST` | `/api/assignments` | Required + CSRF | Create assignment. |
| `PATCH` | `/api/assignments/:id` | Required + CSRF | Update assignment or toggle `submitted`. |
| `DELETE` | `/api/assignments/:id` | Required + CSRF | Delete assignment. |
| `GET` | `/api/exams?subjectId=&upcomingOnly=` | Required | List exams with computed `daysRemaining`. |
| `POST` | `/api/exams` | Required + CSRF | Create exam. |
| `PATCH` | `/api/exams/:id` | Required + CSRF | Update exam. |
| `DELETE` | `/api/exams/:id` | Required + CSRF | Delete exam. |

## Notes (`/api/notes`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/notes?subjectId=&tag=&search=&pinned=` | Required | List notes sorted by pinned + updatedAt, plus `availableTags`. |
| `POST` | `/api/notes` | Required + CSRF | Create Markdown note. |
| `PATCH` | `/api/notes/:id` | Required + CSRF | Update title, content, tags, subject, or pin state. |
| `DELETE` | `/api/notes/:id` | Required + CSRF | Delete note. |

## Analytics & Export (`/api/analytics`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` | Required | Aggregated daily/weekly/monthly trends, planned vs actual, subject distribution, backlog trend, 112-day heatmap, streaks. |
| `GET` | `/api/analytics/export/csv?from=&to=` | Required | Download RFC-4180 CSV with spreadsheet formula-injection neutralization. |

## Validation rules

- Supply real calendar dates as `YYYY-MM-DD` or full ISO timestamps with a timezone for date-time inputs. Exam start times range from `00:00` through `23:59`.
- Keep blank grades empty. Zero is an explicit score. Submission links accept HTTP or HTTPS URLs without embedded sign-in details.
- Session history accepts an optional integer limit from 1 to 200 and a subject ID or `all`. Session end times cannot precede their start times. Reuse the same client session ID when retrying a save.
- Report and CSV queries accept calendar keys in `from` and `to`. Omit unused parameters. The period includes both dates and can span up to 366 days.
