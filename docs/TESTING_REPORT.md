# StudySync verification · 22 December 2026

**36 automated tests passed.** The browser workflow counts as one test. Lint, compilation and demo startup are separate checks.

| Check | Result | What was exercised |
| --- | --- | --- |
| ESLint | 0 errors, 0 warnings | Express source, backend tests, client source and client tests |
| Scheduler | 13/13 | Max-heap, scores, overlaps, locks, overload, capacity and minute totals |
| Authentication | 7/7 | Account lifecycle, cookies, validation and preferences |
| Subjects and tasks | 3/3 | Topic progress, backlog updates and ownership checks |
| Tracking and analytics | 6/6 | Sessions, schedule edits, reminders, notes, reporting and CSV |
| React and helper tests | 6/6 | Login and registration validation, Markdown rendering and formatters |
| Production build | Passed | Vite generated the client and vendor bundles |
| Chromium workflow | 1/1 | See the journey below |
| Deployment rehearsal | Passed locally | Clean server runtime dependencies, client build, Express login page and connected health response |

## Browser journey

A temporary MongoDB instance was seeded with fictional student data. Chromium opened the landing page, logged in, refreshed the dashboard, inspected a scheduler score and loaded analytics. The test checked dark mode, restored a running timer and its goal after a refresh, navigated via the mobile menu and checked the dashboard width at 390 × 844. It then logged out, registered a second student, checked the timer field was empty and created a subject that survived a reload.

[Dashboard](screenshots/dashboard-light.png) · [Scheduler](screenshots/scheduler.png) · [Mobile view](screenshots/dashboard-mobile.png)

## Regression examples

- A 90-minute task with a 30-minute daily cap fits into three days. The split tests check every total from 15 to 1,200 minutes across six different maximum session sizes.
- A previous 60-minute completed block leaves 30 minutes of a 90-minute task. New work starts on or after the planning date.
- Marking a session missed and rescheduling increases its miss count only once. Invalid calendar dates and moves beyond the plan are rejected.
- Separate manual sessions without a client ID receive distinct IDs. Reusing a client ID for a retry preserves the original record.

## Reproduce

Use the project root and the prerequisites in [README](../README.md). Run `npm run install:all`, `npm run lint`, `npm test` and `npm run test:e2e`. The last command includes the production client build. Use a dedicated local test database only. The browser runner starts its own temporary database.

The verification environment used Linux, Node 24.24.0, npm 11.21.3, MongoDB 7.0.14, Vite 6.4.6 and headless Chromium 158. The browser and database executables were supplied through CHROME_PATH and MONGOD_PATH. Tests used a real local database. The phone check used a browser viewport. Windows batch execution, other browser engines, a public service, hosted CI and the original repository history remain unverified.
