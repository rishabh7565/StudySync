# StudySync verification · 22 December 2026

**68 automated tests passed on a fresh clone.** The run used the three committed lockfiles and temporary local MongoDB databases. ESLint and the production build also passed. The release documentation was updated after the run.

| Check | Result | What was exercised |
| --- | --- | --- |
| ESLint | 0 errors, 0 warnings | Express source, backend tests, client source and client tests |
| Scheduler | 13/13 | Max-heap, scores, overlaps, locks, overload, capacity and minute totals |
| Authentication | 9/9 | Account lifecycle, cookies, validation and preferences |
| Subjects and tasks | 3/3 | Topic progress, backlog updates and ownership checks |
| Tracking and analytics | 6/6 | Sessions, schedule edits, reminders, notes, reporting and CSV |
| Record integrity | 7/7 | Concurrent timer saves, session filters, reporting boundaries, ownership and schedule preferences |
| Input validation | 4/4 | Assignment scores and URLs, exam times and calendar dates |
| Trends and CSV | 5/5 | Streaks, backlog totals, quoting and formula handling |
| HTTP errors | 2/2 | Invalid JSON and oversized bodies |
| React and helper tests | 13/13 | Login and registration, Markdown, calendar formatting, theme and dialog accessibility |
| Production build | Passed | Vite generated the client and vendor bundles |
| Chromium workflows | 6/6 | Student workflows and layout checks in UTC and Asia/Kolkata |
| Local demo | Passed | Express served the production build and the health endpoint confirmed a connected database |

## Browser journey

A temporary MongoDB instance was seeded with fictional student data. Chromium opened the landing page, logged in, refreshed the dashboard, inspected a scheduler score and loaded analytics. The test checked dark mode, restored a running timer and its goal after a refresh, navigated via the mobile menu and checked the dashboard width at 390 × 844. It then logged out, registered a second student, checked the timer field was empty and created a subject that survived a reload.

[Dashboard](screenshots/dashboard-light.png) · [Scheduler](screenshots/scheduler.png) · [Mobile view](screenshots/dashboard-mobile.png)

Five additional browser scenarios checked saving preferences, recording a manual session, finding a saved Markdown note, preventing invalid CSV exports and opening all nine study sections at 1,366 and 390 pixels wide. The layout test checks horizontal overflow, uncaught page errors and failed API responses. The browser tests share a disposable demo account and run sequentially.

## Regression examples

- A 90-minute task with a 30-minute daily cap fits into three days. The split tests check every total from 15 to 1,200 minutes across six different maximum session sizes.
- A previous 60-minute completed block leaves 30 minutes of a 90-minute task. New work starts on or after the planning date.
- Marking a session missed and rescheduling increases its miss count only once. Invalid calendar dates and moves beyond the plan are rejected.
- Separate manual sessions without a client ID receive distinct IDs. Reusing a client ID for a retry preserves the original record.

## Reproduce

Use the project root and the prerequisites in [README](../README.md). Run `npm run install:all`, `npm run lint`, `npm test` and `npm run test:e2e`. The last command includes the production client build. Use a dedicated local test database only. The browser runner starts its own temporary database.

The verification environment used Linux, Node 24.24.0, npm 11.21.3, MongoDB 7.0.14, Vite 6.4.6 and headless Chromium 158. The browser and database executables were supplied through CHROME_PATH and MONGOD_PATH. Tests used a real local database. The phone check used a browser viewport. Windows batch execution, other browser engines, a public service, hosted CI and the original repository history remain unverified.
